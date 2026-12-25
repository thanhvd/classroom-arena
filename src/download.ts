/** Hands a file to the browser, which saves it on this computer. Nothing is sent. */
export function download(name: string, text: string) {
  // A type without a meaning of its own, so that no browser changes the end of the name.
  const url = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000) // some browsers read it only after the click
}
