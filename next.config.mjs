/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Allow product photos uploaded to Supabase Storage
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
};
export default nextConfig;
