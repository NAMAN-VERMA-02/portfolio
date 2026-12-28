import Press from '../components/Press.jsx';
import Inside from '../components/Inside.jsx';
import ContactCta from '../components/ContactCta.jsx';

// The press and the walk through the cracked glass, on a page of their own.
export default function FilmPage() {
  return <><h1 className="sr-only">Inside the glass</h1><Press /><Inside /><ContactCta /></>;
}
