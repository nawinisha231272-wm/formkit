const defaults = Object.freeze({
  playground: 4173,
  preview: 4274,
  vanilla: 4181,
  react: 4182,
  angular: 4183,
  angular21: 4184,
  scriptTag: 4285,
  angularCli: 4186,
  benchmark: 4190,
  counts: 4191,
  authorTrial: 4192,
});

const readPort = (name, fallback) => {
  const variable = `OURFORM_E2E_PORT_${name.toUpperCase()}`;
  const raw = process.env[variable];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 65_535)
    throw new Error(`${variable} must be a valid TCP port`);
  return value;
};

export const e2ePorts = Object.freeze(
  Object.fromEntries(
    Object.entries(defaults).map(([name, value]) => [
      name,
      readPort(name, value),
    ]),
  ),
);

export const e2eUrl = (name, path = "") => {
  const port = e2ePorts[name];
  if (port === undefined) throw new Error(`Unknown E2E server: ${name}`);
  return `http://127.0.0.1:${port}${path.startsWith("/") || !path ? path : `/${path}`}`;
};
