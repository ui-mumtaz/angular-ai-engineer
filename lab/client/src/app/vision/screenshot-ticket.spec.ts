import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScreenshotTicket } from './screenshot-ticket';
import { fit } from './shrink';
import { ScreenshotDraft, VisionService } from './vision.service';

describe('screenshot ticket', () => {
  let fixture: ComponentFixture<ScreenshotTicket>, el: HTMLElement, answer: ScreenshotDraft | Error;
  const sent: string[][] = [];
  const settle = async () => { await new Promise((r) => setTimeout(r)); await fixture.whenStable(); };

  beforeEach(async () => {
    sent.length = 0;
    URL.createObjectURL ??= () => ''; URL.revokeObjectURL ??= () => {};
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:demo'); vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
    const api = {
      read: async () => { if (answer instanceof Error) throw answer; return answer; },
      send: async (...v: string[]) => { sent.push(v); return { id: 'T-1' }; },
    };
    TestBed.configureTestingModule({ providers: [{ provide: VisionService, useValue: api }] });
    fixture = TestBed.createComponent(ScreenshotTicket); el = fixture.nativeElement; await fixture.whenStable();
  });
  const choose = async () => {
    const input = el.querySelector<HTMLInputElement>('#shot')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'error.png')], configurable: true });
    input.dispatchEvent(new Event('change')); await settle();
  };

  it('shows an unsure code next to the picture, and sends what the person corrected', async () => {
    answer = { outcome: 'draft', draftId: 'd1', message: 'Please compare the values.', code: { value: 'E3085', sure: false }, privateData: ['email'] };
    await choose();
    expect(el.textContent).toContain('Please compare it with the picture');
    expect(el.textContent).toContain('an email address');
    expect(el.querySelector('img')).not.toBeNull();
    const code = el.querySelector<HTMLInputElement>('#code')!;
    code.value = 'E3086'; code.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit')); await settle();
    expect(sent).toEqual([['d1', 'E3086', '']]);
    expect(el.querySelector('[role=status]')!.textContent).toContain('T-1');
  });

  it('offers no ticket when there is nothing to report, and says why', async () => {
    answer = { outcome: 'ask_again', message: "We can't read this picture.", privateData: [] };
    await choose();
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelector('[role=status]')!.textContent).toContain("can't read");
  });

  it('shows an error and stays usable', async () => {
    answer = new Error('This picture is bigger than 5 MB.');
    await choose();
    expect(el.textContent).toContain('bigger than 5 MB');
    expect(el.querySelector<HTMLInputElement>('#shot')!.disabled).toBe(false);
  });

  it('makes a large picture smaller, and never a small one bigger', () => {
    expect(fit(3840, 2160)).toEqual({ width: 2048, height: 1152 });
    expect(fit(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
