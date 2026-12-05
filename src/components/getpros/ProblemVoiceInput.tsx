import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { transcribeVoice } from "@/lib/transcribe-voice.functions";
import { usePreferredLanguage } from "@/lib/language-preference";
import { useAuth } from "@/lib/auth";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

type Status = "idle" | "requesting" | "listening" | "transcribing";

/** Uses the existing multilingual transcriber; never starts recording on page load. */
export function ProblemVoiceInput({ value, onChange, onBusyChange, disabled = false }: {
  value: string;
  onChange: (text: string) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}) {
  const { language } = usePreferredLanguage();
  const es = language === "es";
  const { user } = useAuth();
  const transcribe = useServerFn(transcribeVoice);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<"denied" | "unsupported" | "empty" | "failed" | "signin" | null>(null);
  const session = useRef(0);
  const active = useRef<{ recorder: MediaRecorder; stream: MediaStream } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const release = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    active.current?.stream.getTracks().forEach((track) => track.stop());
    active.current = null;
  };

  const cancel = () => {
    session.current += 1;
    const recorder = active.current?.recorder;
    if (recorder?.state === "recording") recorder.stop();
    release();
    setStatus("idle");
    setError(null);
    onBusyChange(false);
  };

  useEffect(() => () => {
    session.current += 1;
    const recorder = active.current?.recorder;
    if (recorder?.state === "recording") recorder.stop();
    release();
  }, []);

  const start = async () => {
    if (status !== "idle" || disabled) return;
    setError(null);
    if (!user) { setError("signin"); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("unsupported");
      return;
    }
    const token = ++session.current;
    const base = value.trim();
    setStatus("requesting");
    onBusyChange(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== token) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mimeType = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]
        .find((mime) => MediaRecorder.isTypeSupported(mime));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      active.current = { recorder, stream };
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        if (session.current !== token) return;
        release();
        const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/mp4" });
        if (audio.size < 200) {
          setError("empty");
          setStatus("idle");
          onBusyChange(false);
          return;
        }
        setStatus("transcribing");
        try {
          const audioDataBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("Audio read failed"));
            reader.onload = () => resolve(String(reader.result ?? "").split(",")[1] ?? "");
            reader.readAsDataURL(audio);
          });
          if (session.current !== token) return;
          const result = await transcribe({ data: { audioDataBase64, mimeType: audio.type } });
          if (session.current !== token) return;
          const spoken = result.text.trim();
          if (spoken) onChange(base ? `${base} ${spoken}` : spoken);
          else setError("empty");
        } catch {
          if (session.current === token) setError("failed");
        } finally {
          if (session.current === token) {
            setStatus("idle");
            onBusyChange(false);
          }
        }
      };
      recorder.onerror = () => {
        if (session.current !== token) return;
        cancel();
        setError("failed");
      };
      recorder.start();
      setStatus("listening");
      timer.current = setTimeout(() => {
        if (session.current === token && recorder.state === "recording") recorder.stop();
      }, 60_000);
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop());
      if (session.current !== token) return;
      release();
      const name = cause instanceof Error ? cause.name : "";
      setError(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed");
      setStatus("idle");
      onBusyChange(false);
    }
  };

  const messages = es ? {
    signin: "Inicia sesión para analizar tu grabación.",
    denied: "El acceso al micrófono está bloqueado. Permítelo en tu navegador o escribe el problema.",
    unsupported: "Este navegador no permite grabar audio. Escribe el problema.",
    empty: "No se escuchó ninguna palabra. Inténtalo otra vez o escribe el problema.",
    failed: "No pudimos transcribir el audio. Inténtalo otra vez o escribe el problema.",
  } : {
    signin: "Sign in to analyze your recording.",
    denied: "Microphone access is blocked. Allow it in your browser or type the problem.",
    unsupported: "This browser cannot record audio. Type the problem instead.",
    empty: "No speech was detected. Try again or type the problem.",
    failed: "We couldn't transcribe the audio. Try again or type the problem.",
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" className="min-h-11 gp-btn gp-btn-secondary"
          disabled={disabled || status === "requesting" || status === "transcribing"}
          aria-pressed={status === "listening"}
          onClick={() => status === "listening" ? active.current?.recorder.stop() : void start()}>
          {status === "requesting" || status === "transcribing" ? <Loader2 className="animate-spin motion-reduce:animate-none" />
            : status === "listening" ? <Square /> : <Mic />}
          {status === "listening" ? (es ? "Terminar grabación" : "Stop recording")
            : status === "transcribing" ? (es ? "Transcribiendo…" : "Transcribing…")
            : status === "requesting" ? (es ? "Abriendo micrófono…" : "Opening microphone…")
            : (es ? "Habla del problema" : "Speak your problem")}
        </Button>
        {status !== "idle" && <Button type="button" variant="ghost" size="icon" className="h-11 w-11"
          aria-label={es ? "Cancelar grabación" : "Cancel voice input"} title={es ? "Cancelar" : "Cancel"} onClick={cancel}><X /></Button>}
        <span role="status" className="text-sm text-muted-foreground">
          {status === "listening" ? (es ? "Escuchando…" : "Listening…") : ""}
        </span>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{messages[error]}</p>}
      {error === "signin" && <Link to="/login" search={{ next: "/snap" }} className="gp-link">{es ? "Iniciar sesión" : "Sign in"}</Link>}
    </div>
  );
}