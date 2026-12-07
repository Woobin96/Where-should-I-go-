export type Target = {type:'region' | 'place'; id:string};
export type Review = {id:string; author_id:string; rating:number; body:string; created_at:string};
export type Draft = Pick<Review,'rating'|'body'>;
export const demoAuthor = 'local-device';

export function checkDraft({rating,body}: Draft) {
  const clean = body.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !clean || clean.length > 1000) {
    throw new Error('별점과 1~1,000자의 후기를 입력해 주세요.');
  }
  return {rating,body:clean};
}

export type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
export function localReviews(storage: Storage) {
  let pending: Promise<unknown> = Promise.resolve();
  const prefix = (target: Target) => 'eodigaji:reviews:v1:' + target.type + ':' + target.id;
  async function list(target: Target): Promise<Review[]> {
    const saved = await storage.getItem(prefix(target));
    return saved ? JSON.parse(saved) : [];
  }
  function modify(target: Target, change: (rows: Review[]) => Review[]) {
    const job = pending.then(async () => {
      const rows = change(await list(target));
      await storage.setItem(prefix(target),JSON.stringify(rows));
    });
    pending = job.catch(() => {});
    return job;
  }
  return {
    list,
    save(target: Target, draft: Draft, id?: string) {
      const clean = checkDraft(draft);
      return modify(target, rows => {
        if (id) {
          if (!rows.some(row => row.id === id && row.author_id === demoAuthor)) throw new Error('후기를 찾을 수 없어요.');
          return rows.map(row => row.id === id ? {...row,...clean} : row);
        }
        return [{...clean,id:Date.now() + '-' + Math.random().toString(36).slice(2),author_id:demoAuthor,created_at:new Date().toISOString()},...rows];
      });
    },
    remove(target: Target, id: string) {
      return modify(target, rows => rows.filter(row => row.id !== id || row.author_id !== demoAuthor));
    },
  };
}
