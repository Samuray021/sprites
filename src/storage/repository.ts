import { newSave, type SaveV2 } from '../progression/save';
import { validateSave } from './validation';

const request = <T>(task: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  task.onsuccess = () => resolve(task.result);
  task.onerror = () => reject(task.error);
});
export class RevisionConflict extends Error {
  constructor() { super('Сохранение изменилось в другой вкладке. Перезагрузите страницу.'); }
}

export class SaveRepository {
  private db?: IDBDatabase;
  private revision = 0;
  private needsRecovery = false;
  private pending = Promise.resolve();
  recovery = '';
  migrated = false;

  async open() {
    const opening = indexedDB.open('sprites', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('profile');
    this.db = await request(opening);
    this.db.onversionchange = () => this.db?.close();
    const store = this.db.transaction('profile').objectStore('profile');
    const [current, previous] = await Promise.all([request(store.get('current')), request(store.get('previous'))]);
    if (current === undefined && previous === undefined) return newSave();
    this.revision = Number.isSafeInteger(current?.revision) ? current.revision : 0;
    try {
      const save = validateSave(current);
      this.migrated = current.schemaVersion !== save.schemaVersion || current.activeSession !== save.activeSession;
      return save;
    } catch {
      const backup = validateSave(previous);
      this.needsRecovery = true;
      this.migrated = previous.schemaVersion !== backup.schemaVersion;
      this.recovery = 'Восстановлена предыдущая версия сохранения.';
      return backup;
    }
  }

  save(state: SaveV2): Promise<void> {
    const snapshot = structuredClone(state);
    const task = this.pending.catch(() => {}).then(async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          await this.commit(snapshot);
          return;
        } catch (error) {
          if (error instanceof RevisionConflict || attempt === 1) throw error;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    });
    this.pending = task;
    return task;
  }

  private async commit(snapshot: SaveV2) {
    if (!this.db) throw new Error('Хранилище недоступно');
    const transaction = this.db.transaction('profile', 'readwrite');
    const store = transaction.objectStore('profile');
    let conflict = false;
    const committed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(conflict ? new RevisionConflict() : transaction.error ?? new Error('Запись прервана'));
    });
    const read = store.get('current');
    read.onsuccess = () => {
      const current = read.result;
      const seen = Number.isSafeInteger(current?.revision) ? current.revision : 0;
      if (seen !== this.revision) {
        conflict = true;
        transaction.abort();
        return;
      }
      if (current && !this.needsRecovery) store.put(current, 'previous');
      store.put({ ...snapshot, revision: seen + 1, updatedAt: new Date().toISOString() }, 'current');
    };
    await committed;
    this.revision++;
    this.needsRecovery = false;
  }
}
