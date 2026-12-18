let done;
export const stageReady = new Promise((r) => { done = r; });
export const markReady = () => done();
