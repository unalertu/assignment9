export default function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <div role="alert" style={{ color: "#a31919" }}>
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail, index) => <li key={index}>{detail}</li>)}
        </ul>
      )}
    </div>
  );
}
