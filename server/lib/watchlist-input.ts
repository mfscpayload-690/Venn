function invalid(message: string): never {
  throw createError({ statusCode: 400, message });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function required(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) invalid(`Enter a valid ${field}.`);
  return value.trim();
}

function component(input: unknown) {
  if (!isObject(input)) invalid('Invalid component.');
  const vendor = required(input.vendor, 'vendor');
  const product = required(input.product, 'product');
  const type = input.type === undefined ? 'app' : required(input.type, 'component type');
  const raw =
    input.versions === undefined ? [input.version === undefined ? '*' : input.version] : input.versions;
  if (!Array.isArray(raw) || !raw.length) invalid('Enter at least one version or *.');
  // Older clients stored comma-separated patterns in a single array element.
  const versions = raw
    .flatMap((value) => required(value, 'version').split(','))
    .map((value) => {
      const pattern = required(value, 'version');
      if (!/^[^\s*,]*\*?$/.test(pattern)) invalid('Use * only at the end of a version.');
      return pattern;
    });
  return { vendor, product, type, versions: [...new Set(versions)] };
}

export function watchlistInput(body: unknown, partial = false) {
  if (!isObject(body)) invalid('Expected a watchlist object.');
  const fields = ['name', 'description', 'products', 'minCvssScore', 'alertOnKevOnly', 'requirePoC'];
  if (!fields.some((key) => Object.hasOwn(body, key))) invalid('No watchlist fields supplied.');
  const name = partial && body.name === undefined ? undefined : required(body.name, 'name');
  const { description, minCvssScore, products, alertOnKevOnly, requirePoC } = body;
  if (description != null && typeof description !== 'string') invalid('Invalid description.');
  if (
    minCvssScore !== undefined &&
    (typeof minCvssScore !== 'number' ||
      !Number.isFinite(minCvssScore) ||
      minCvssScore < 0 ||
      minCvssScore > 10)
  ) {
    invalid('Minimum CVSS must be a number from 0 to 10.');
  }
  if (
    (alertOnKevOnly !== undefined && typeof alertOnKevOnly !== 'boolean') ||
    (requirePoC !== undefined && typeof requirePoC !== 'boolean')
  ) {
    invalid('Invalid alert preferences.');
  }
  let serialized: string | undefined;
  if (!partial || products !== undefined) {
    if (!Array.isArray(products) || !products.length) invalid('Add at least one component.');
    serialized = JSON.stringify(products.map(component));
  }
  return {
    name,
    products: serialized,
    minCvssScore,
    alertOnKevOnly,
    requirePoC,
    description: typeof description === 'string' ? description.trim() : description,
  };
}
