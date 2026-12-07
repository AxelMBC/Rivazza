export const AC_HOST = process.env.AC_HOST || "127.0.0.1";

export const isLoopback = (host: string): boolean =>
  /^(127\.|localhost$|::1$)/i.test(host);
