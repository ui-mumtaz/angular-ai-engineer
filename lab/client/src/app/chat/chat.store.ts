import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, exhaustMap, map, merge, takeWhile, tap } from 'rxjs';
import { ChatStreamService } from '../chat-stream.service';
import { Answer, AnswerEvent, Message, announce, applyEvent, isOpen, toHistory } from './message';

/** Signals hold what is true now. RxJS handles what happens over time: one question at a time, and stop. */
@Injectable()
export class ChatStore {
  private readonly api = inject(ChatStreamService);
  private readonly list = signal<Message[]>([]);
  private readonly questions = new Subject<string>();
  private readonly stops = new Subject<void>();
  private nextId = 1;

  readonly messages = this.list.asReadonly();
  readonly busy = computed(() => isOpen(this.list().at(-1)));
  readonly announcement = computed(() => announce(this.list().at(-1)));

  constructor() {
    this.questions
      .pipe(exhaustMap((text) => this.answer(text)), takeUntilDestroyed()) // component gone: the request is aborted
      .subscribe();
  }

  send(text: string) { this.questions.next(text); }
  stop() { this.stops.next(); }

  private answer(text: string): Observable<AnswerEvent> {
    const question: Message = { id: this.nextId++, role: 'user', text };
    const id = this.nextId++;
    const history = toHistory([...this.list(), question]);
    this.list.update((all) => [...all, question, { id, role: 'assistant', text: '', state: 'waiting', note: '' }]);

    const stopped = this.stops.pipe(map(() => ({ type: 'stopped' as const })));
    return merge(this.api.stream(history), stopped).pipe(
      takeWhile((event) => event.type === 'delta', true), // the first other event ends the answer and closes the stream
      tap((event) => this.list.update((all) => all.map((m) => (m.id === id ? applyEvent(m as Answer, event) : m)))),
    );
  }
}
