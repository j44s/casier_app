import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le dossier de stockage ne doit pas être inclus dans le bundle serveur.
  outputFileTracingExcludes: { "*": ["./storage/**"] },
};

export default nextConfig;
