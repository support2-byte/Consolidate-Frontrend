export const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const fileNameFromResponse = (res, fallback) => {
  const header = res.headers?.["content-disposition"] || "";
  const m = /filename="?([^";]+)"?/i.exec(header);
  return m ? m[1] : fallback;
};
