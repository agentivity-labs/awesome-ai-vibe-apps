export function PanelHead({ title, tag }: { title: string; tag: string }) {
  return (
    <div className="panel-head">
      <div className="panel-title">{title}</div>
      <div className="panel-tag">{tag}</div>
    </div>
  );
}
