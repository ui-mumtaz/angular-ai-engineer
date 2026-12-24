import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, exhaustMap, map, merge, takeWhile, tap, timer } from 'rxjs';
import { ChatStreamService } from '../chat-stream.service';
import { loadHistory, saveHistory } from './history';
import { Answer, AnswerEvent, Message, announce, applyEvent, canRetry, goesOn, isOpen, newAnswer, toHistory } from './message';

const SLOW_MS = 8_000;

/** Signals hold what is true now. RxJS handles what happens over time: one question at a time, and stop. */
@Injectable()
export class ChatStore {
  private readonly api = inject(ChatStreamService);
  private readonly list = signal<Message[]>(loadHistory());
  private readonly answers = new Subject<Answer>();
  private readonly stops = new Subject<void>();
  private nextId = Math.max(0, ...this.list().map((m) => m.id)) + 1;

  readonly messages = this.list.asReadonly();
  readonly busy = computed(() => isOpen(this.list().at(-1)));
  readonly announcement = computed(() => announce(this.list().at(-1)));

  constructor() {
    this.answers
      .pipe(exhaustMap((answer) => this.run(answer)), takeUntilDestroyed()) // component gone: the request is aborted
      .subscribe();
    effect(() => {
      const all = this.list(), last = all.at(-1);
      if (last?.role === 'assistant' && last.state === 'writing') return; // save at the start and at the end, not for every piece
      saveHistory(all);
    });
  }

  send(text: string) {
    if (this.busy()) return;
    this.list.update((all) => [...all, { id: this.nextId++, role: 'user', text }]);
    this.answers.next(newAnswer(this.nextId++));
  }

  stop() { this.stops.next(); }

  /** The same question again. The new answer takes the place of the failed one. */
  retry() {
    const last = this.list().at(-1);
    if (last?.role !== 'assistant' || !canRetry(last)) return;
    this.list.update((all) => all.slice(0, -1));
    this.answers.next(newAnswer(last.id, last.tries + 1));
  }

  clear() {
    this.stop(); // first end the running answer, then forget everything
    this.list.set([]);
  }

  private run(answer: Answer): Observable<AnswerEvent> {
    const history = toHistory(this.list());
    this.list.update((all) => [...all, answer]);

    const stopped = this.stops.pipe(map(() => ({ type: 'stopped' as const })));
    const slow = timer(SLOW_MS).pipe(map(() => ({ type: 'slow' as const })));
    return merge(this.api.stream(history), stopped, slow).pipe(
      takeWhile(goesOn, true), // the first event that ends the answer also closes the stream
      tap((event) => this.list.update((all) => all.map((m) => (m.id === answer.id ? applyEvent(m as Answer, event) : m)))),
    );
  }
}
