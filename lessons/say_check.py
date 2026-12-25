"""python say_check.py clip.wav "text one" "text two": which of the sentences fits the clip better? (whisper small.en, higher is better)"""
import sys, torch, whisper
from whisper.tokenizer import get_tokenizer
torch.set_num_threads(4)
m = whisper.load_model('small.en')
e = m.encoder(whisper.log_mel_spectrogram(whisper.pad_or_trim(whisper.load_audio(sys.argv[1]))).unsqueeze(0))
tk = get_tokenizer(False); sot = list(tk.sot_sequence_including_notimestamps)
print(whisper.decode(m, e[0], whisper.DecodingOptions(language='en', fp16=False, without_timestamps=True)).text, flush=True)
for t in sys.argv[2:]:
    ids = sot + tk.encode(' ' + t)
    lp = m.decoder(torch.tensor([ids]), e).log_softmax(-1)[0]
    print(round(sum(lp[i - 1, ids[i]].item() for i in range(len(sot), len(ids))), 2), t, flush=True)
