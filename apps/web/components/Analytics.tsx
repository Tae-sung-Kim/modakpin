/** Cloudflare Web Analytics(쿠키 없음). 토큰이 없으면 넣지 않는다. */
export function Analytics({ token }: { token: string | undefined }) {
  if (!token) return null;
  return (
    <script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
