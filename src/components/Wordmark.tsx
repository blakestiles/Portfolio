/** The name in plain type; when the 3D runs, blocks spell it instead and the stylesheet hides this. */
const Wordmark = ({ text }: { text: string }) => <p className="wordmark" aria-hidden="true">{text}</p>;

export default Wordmark;
