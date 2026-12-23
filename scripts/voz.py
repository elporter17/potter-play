# Narración local: convierte varias frases a WAV cargando la voz una sola vez. Sin internet ni APIs: el modelo de voz
# es un archivo que vive en la máquina (.tools/ en local, caché en GitHub Actions).
#   Kokoro (github.com/thewh1teagle/kokoro-onnx): {"motor": "kokoro", "voz": "em_alex", "modelo": "kokoro-v1.0.onnx", "voces": "voices-v1.0.bin"}
#   Piper  (github.com/OHF-Voice/piper1-gpl):     {"motor": "piper", "modelo": "es_MX-claude-high.onnx"}
#   Kokoro lee español latino: "idioma": "es-419" (por defecto). Con "es" suena con la z de España
# Más: {"dir": "carpeta", "textos": ["...", ...], "velocidad": 1.0}. Salida: dir/000.wav, dir/001.wav, ... en el mismo orden,
# y por stdout {"n": frases, "acento": "latino" | "original"} («original» = alguna frase salió con el modo de siempre)
import json
import os
import sys
import wave

pedido = json.load(sys.stdin)
os.makedirs(pedido["dir"], exist_ok=True)
velocidad = float(pedido.get("velocidad", 1.0))
acento = "latino"
salida = lambda i: os.path.join(pedido["dir"], f"{i:03d}.wav")

if pedido["motor"] == "kokoro":
    import numpy as np
    from kokoro_onnx import Kokoro

    k = Kokoro(pedido["modelo"], pedido["voces"])
    idioma = pedido.get("idioma", "es-419")

    # Fonemas del español de América: z, ce y ci como «s»; ll como «y». espeak lo trae como «es-419»; si esa instalación no lo
    # tiene, se parte del español de España y se cambian esos sonidos. «jj» (así escribe es-419 la ll entre vocales) pasa a ser
    # la misma «y» de «hoyo», que es la que la voz conoce
    def latino(texto):
        try:
            f = k.tokenizer.phonemize(texto, idioma)
        except Exception as e:
            print(f"Sin {idioma} en espeak ({e}): se adapta el español de España", file=sys.stderr)
            f = k.tokenizer.phonemize(texto, "es")
        return f.replace("jj", "ʝ").replace("sθ", "s").replace("θ", "s").replace("ʎ", "ʝ")

    def leer(texto):
        global acento
        if idioma != "es":
            try:
                return k.create(latino(texto), voice=pedido["voz"], speed=velocidad, is_phonemes=True)
            except Exception as e:
                print(f"Acento latino falló ({e}): se lee como antes", file=sys.stderr)
        acento = "original"
        return k.create(texto, voice=pedido["voz"], speed=velocidad, lang="es")

    for i, texto in enumerate(pedido["textos"]):
        audio, sr = leer(texto)
        pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes()
        with wave.open(salida(i), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm)
else:
    from piper import PiperVoice, SynthesisConfig

    voz = PiperVoice.load(pedido["modelo"])
    config = SynthesisConfig(length_scale=1 / velocidad, noise_scale=0.6, noise_w_scale=0.8)
    for i, texto in enumerate(pedido["textos"]):
        with wave.open(salida(i), "wb") as w:
            voz.synthesize_wav(texto, w, syn_config=config)
print(json.dumps({"n": len(pedido["textos"]), "acento": acento}))
