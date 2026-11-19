import { notFound } from "next/navigation";

// Any URL no other route claims lands here, so the 404 renders inside the site shell (header and footer) instead of bare.
export default function Missing() {
  notFound();
}
