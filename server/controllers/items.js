import { categories, environments, validateSoftware } from '../models/software.js';

export function itemController(store) {
  function save(req, res, isUpdate) {
    const { values, errors } = validateSoftware(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: 'Check the highlighted fields.', errors });
    }
    const record = isUpdate ? store.update(req.params.id, values) : store.create(values);
    if (!record) return res.status(404).json({ message: 'Software record not found.' });
    return res.status(isUpdate ? 200 : 201).json(record);
  }

  return {
    list(req, res) {
      const { category, environment, q } = req.query;
      if ((category !== undefined && !categories.includes(category))
        || (environment !== undefined && !environments.includes(environment))
        || (q !== undefined && (typeof q !== 'string' || q.length > 100))) {
        return res.status(400).json({ message: 'Supply a valid category, environment, or search query.' });
      }
      return res.json(store.list({ category, environment, query: q?.trim() }));
    },
    get(req, res) {
      const record = store.get(req.params.id);
      return record ? res.json(record) : res.status(404).json({ message: 'Software record not found.' });
    },
    create(req, res) { return save(req, res, false); },
    update(req, res) { return save(req, res, true); },
    remove(req, res) {
      if (!store.remove(req.params.id)) return res.status(404).json({ message: 'Software record not found.' });
      return res.status(204).end();
    }
  };
}
