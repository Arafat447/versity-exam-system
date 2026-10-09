export type DraftAnswer = { selected_option_id?: number | null; written_answer?: string | null };
export type SaveStatus = 'saved' | 'saving' | 'error';
/** Serial writes prevent an older response from overwriting a newer answer. */
export class AnswerSaveQueue {
 private tail: Promise<void> = Promise.resolve();
 private dirty = new Map<number, { revision: number; answer: DraftAnswer }>();
 private revision = 0;
 private pending = 0;
 private listeners = new Set<(status: SaveStatus) => void>();
 private save: (id: number, answer: DraftAnswer) => Promise<unknown>;
 constructor(save: (id: number, answer: DraftAnswer) => Promise<unknown>) { this.save = save; }
 setWriter(save: (id: number, answer: DraftAnswer) => Promise<unknown>) { this.save = save; }
 snapshot(): Record<number, DraftAnswer> { return Object.fromEntries([...this.dirty].map(([id, value]) => [id, { ...value.answer }])); }
 get status(): SaveStatus { return this.pending ? 'saving' : this.dirty.size ? 'error' : 'saved'; }
 subscribe(listener: (status: SaveStatus) => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
 private emit() { this.listeners.forEach(listener => listener(this.status)); }
 enqueue(id: number, answer: DraftAnswer) {
   const revision = ++this.revision;
   this.dirty.set(id, { revision, answer: { ...answer } });
   this.pending++; this.emit();
   this.tail = this.tail.then(async () => {
     try { if (this.dirty.get(id)?.revision !== revision) return; await this.save(id, answer); if (this.dirty.get(id)?.revision === revision) this.dirty.delete(id); }
     catch { /* Keep the most recent answer for an explicit retry. */ }
     finally { this.pending--; this.emit(); }
   });
   return this.tail;
 }
 async flush() {
   await this.tail;
   const retry = [...this.dirty.entries()];
   retry.forEach(([id, value]) => { void this.enqueue(id, value.answer); });
   await this.tail;
   if (this.dirty.size) throw new Error('Unsaved answers');
 }
}
