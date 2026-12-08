export async function shareTextFile(name: string, text: string, mime: string): Promise<void> {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  a.click();
}
