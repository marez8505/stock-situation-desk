// No database needed for this app — all data comes from yahoo-finance2 API
export interface IStorage {}

export class MemoryStorage implements IStorage {}

export const storage = new MemoryStorage();
