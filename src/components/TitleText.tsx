interface Props {
  title: string;
}

export default function TitleText({ title }: Props) {
  return (
    <>
      {title.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part))}
    </>
  );
}
