/** Keep the channel readable without repeating the company name in the card. */
export default function JobCardChannelLabel({ children }: { children: string }) {
  return <bdi className="block wrap-anywhere text-xs leading-relaxed text-slate-600">{children}</bdi>;
}
