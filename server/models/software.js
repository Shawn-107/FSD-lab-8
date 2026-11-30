export const categories = ['Framework', 'Runtime', 'Database', 'Operating system', 'Infrastructure'];
export const environments = ['Production', 'Staging', 'Development'];
export const priorities = ['Critical', 'High', 'Medium', 'Low'];

export function validateSoftware(input) {
  const values = {};
  const errors = {};
  for (const [name, max] of Object.entries({ product: 80, vendor: 80, version: 40, notes: 500 })) {
    const value = input?.[name] ?? (name === 'notes' ? '' : null);
    if (typeof value !== 'string' || value.trim().length > max || (name !== 'notes' && !value.trim())) {
      errors[name] = name === 'notes' ? 'Enter up to 500 characters.' : `Enter 1 to ${max} characters.`;
    } else {
      values[name] = value.trim();
    }
  }
  for (const [name, options] of Object.entries({ category: categories, environment: environments, priority: priorities })) {
    if (options.includes(input?.[name])) values[name] = input[name];
    else errors[name] = `Choose a valid ${name}.`;
  }
  return { values, errors };
}
