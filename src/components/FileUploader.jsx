import React, { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { useNotice } from "../context/NotificationContext";
import { cameraFile, validateCapture } from "../utils/capture";
function Preview({ file, remove }) {
  const [src, set] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="preview">
      {file.type.startsWith("video") ? (
        <video src={src} controls />
      ) : (
        <img src={src} alt={file.name} />
      )}
      <small>{file.name}</small>
      <button type="button" onClick={remove} aria-label={"Remove " + file.name}>
        <X size={14} />
      </button>
    </div>
  );
}
export default function FileUploader({ files, setFiles, photoOnly = false }) {
  const { alert } = useNotice();
  const stream = useRef(null),
    video = useRef(null),
    recorder = useRef(null),
    timeout = useRef(null),
    generation = useRef(0);
  const [state, setState] = useState("off"),
    [error, setError] = useState("");
  function release() {
    generation.current++;
    clearTimeout(timeout.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }
  useEffect(() => () => release(), []);
  function close() {
    release();
    setState("off");
  }
  async function open() {
    setError("");
    setState("starting");
    const request = ++generation.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Live capture needs a camera and an HTTPS or localhost connection.",
        );
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      if (request !== generation.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
      await video.current.play();
      if (request === generation.current) setState("ready");
    } catch (e) {
      if (request !== generation.current) return;
      close();
      setError(
        e.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access and try again."
          : e.name === "NotFoundError"
            ? "No camera found. Open this page on a device with a camera."
            : e.message,
      );
    }
  }
  function add(blob, ext) {
    if (!blob?.size) {
      setError("No media captured. Please try again.");
      return;
    }
    try {
      const file = cameraFile(blob, ext);
      validateCapture([file]);
      setFiles((old) => [...old, file]);
      alert("Capture added.");
      close();
    } catch (e) {
      setError(e.message);
    }
  }
  function snap() {
    const frame = video.current,
      canvas = document.createElement("canvas");
    if (!frame?.videoWidth) return;
    const scale = Math.min(1, 1600 / frame.videoWidth);
    canvas.width = Math.round(frame.videoWidth * scale);
    canvas.height = Math.round(frame.videoHeight * scale);
    canvas.getContext("2d").drawImage(frame, 0, 0, canvas.width, canvas.height);
    const request = generation.current;
    canvas.toBlob(
      (blob) => {
        if (request === generation.current) add(blob, "jpg");
      },
      "image/jpeg",
      0.85,
    );
  }
  function record() {
    try {
      const r = new MediaRecorder(stream.current, {
          videoBitsPerSecond: 2000000,
        }),
        chunks = [],
        request = generation.current;
      recorder.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        clearTimeout(timeout.current);
        if (request !== generation.current) return;
        setState("ready");
        const type = r.mimeType || chunks[0]?.type || "video/webm";
        add(new Blob(chunks, { type }), type.includes("mp4") ? "mp4" : "webm");
      };
      r.onerror = () => {
        close();
        setError("Recording failed. Reopen the camera to try again.");
      };
      r.start();
      setState("recording");
      timeout.current = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div>
      <div className="dropzone">
        <Camera />
        <strong>Live camera evidence</strong>
        <small>
          {photoOnly
            ? "Capture a photo of the repair."
            : "Capture a photo or a short video on site."}
        </small>
        <video
          ref={video}
          muted
          playsInline
          autoPlay
          hidden={state === "off"}
          style={{ maxHeight: 260, borderRadius: 8 }}
        />
        <div className="actions">
          {state === "off" ? (
            <button type="button" onClick={open}>
              Open camera
            </button>
          ) : (
            <>
              {state === "starting" && (
                <span role="status">Opening camera…</span>
              )}
              {state === "ready" && (
                <>
                  <button type="button" onClick={snap}>
                    Take photo
                  </button>
                  {!photoOnly && typeof MediaRecorder !== "undefined" && (
                    <button type="button" onClick={record}>
                      Record video (30s max)
                    </button>
                  )}
                </>
              )}
              {state === "recording" && (
                <button
                  type="button"
                  onClick={() =>
                    recorder.current?.state === "recording" &&
                    recorder.current.stop()
                  }
                >
                  Stop and save video
                </button>
              )}
              <button type="button" onClick={close}>
                Close camera
              </button>
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <div className="previews">
        {files.map((f, i) => (
          <Preview
            key={i + f.name}
            file={f}
            remove={() => setFiles((old) => old.filter((_, j) => i !== j))}
          />
        ))}
      </div>
    </div>
  );
}
