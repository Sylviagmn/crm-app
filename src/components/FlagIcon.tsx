type Props = { code: string; lg?: boolean };

export default function FlagIcon({ code, lg = false }: Props) {
  if (!code || code === "OTHER") return <span style={{ fontSize: 12 }}>🌍</span>;
  const lower = code.toLowerCase();
  return (
    <img
      src={`https://flagcdn.com/20x15/${lower}.png`}
      srcSet={`https://flagcdn.com/40x30/${lower}.png 2x`}
      alt={code}
      width={lg ? 24 : 20}
      height={lg ? 18 : 15}
      style={{ display: "inline-block", verticalAlign: "middle", borderRadius: 2, flexShrink: 0 }}
    />
  );
}
