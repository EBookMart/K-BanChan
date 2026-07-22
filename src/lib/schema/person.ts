import { Person } from "schema-dts";

export function getPersonSchema(): Person {
  return {
    "@type": "Person"
  };
}
