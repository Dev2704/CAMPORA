// Restrict the normal prototype submission path to media produced by the live camera.
const captured = new WeakSet();
export function cameraFile(blob, extension) {
  const file = new File([blob], "capture-" + Date.now() + "." + extension, {
    type: blob.type,
  });
  captured.add(file);
  return file;
}
export function validateCapture(files) {
  for (const file of files || []) {
    if (!captured.has(file))
      throw Error("Use the live camera to attach evidence.");
    const limit = file.type.startsWith("video/") ? 25 : 5;
    if (file.size > limit * 1024 ** 2)
      throw Error("Capture exceeds " + limit + " MB. Try a shorter capture.");
  }
}
