import { Organization, ImageObject } from "schema-dts";
import { SITE_URL } from "@/lib/site";
import { SCHEMA_IDS } from "./ids";

interface OrganizationProps {
  alternateName?: string;
  description?: string;
}

export function getOrganizationSchema({ alternateName, description }: OrganizationProps = {}): Organization {
  const logo: ImageObject = {
    "@type": "ImageObject",
    url: `${SITE_URL}/logos/logo-kbanchan-final.png`,
    width: "2048",
    height: "2048"
  };

  const org: Organization = {
    "@type": "Organization",
    "@id": SCHEMA_IDS.ORGANIZATION,
    name: "K-BanChan",
    url: SITE_URL,
    logo,
    parentOrganization: {
      "@type": "Organization",
      "@id": SCHEMA_IDS.PARENT_ORGANIZATION,
      name: "Hangyeol Media"
    },
    knowsAbout: [
      "Korean cuisine",
      "banchan",
      "fermentation",
      "food classification",
      "Korean food philosophy"
    ]
  };

  if (alternateName) {
    org.alternateName = alternateName;
  }
  if (description) {
    org.description = description;
  }

  return org;
}
