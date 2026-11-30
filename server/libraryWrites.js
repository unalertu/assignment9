let pendingWrite = Promise.resolve();

// Keep author checks and writes together in this server process.
export function runLibraryWrite(write) {
  const result = pendingWrite.then(write);
  pendingWrite = result.catch(() => {});
  return result;
}
