export default function Aurora({ rich = false }: { rich?: boolean }) {
  return (
    <div className="aurora" aria-hidden="true">
      <i /><i /><i /><i />
      {rich && <><b /><b /><b /></>}
    </div>
  );
}
