import { SITE_URL } from "@/lib/site";

export const SCHEMA_IDS = {
  ORGANIZATION: `${SITE_URL}/#organization`,
  PARENT_ORGANIZATION: `${SITE_URL}/#parent-organization`,
  WEBSITE: `${SITE_URL}/#website`,
  UKSC: `${SITE_URL}/#uksc`,
  CUTTING_METHODS: `${SITE_URL}/#korean-cutting-methods`,
} as const;
