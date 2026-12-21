import { PublicNav } from "@/components/layout/public-nav";
import { PublicFooter } from "@/components/layout/public-footer";
import { navLinks } from "@/lib/config/company";
import { getSessionUser } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/guards";
import { getCompanyProfile } from "@/lib/services/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [company, user] = await Promise.all([getCompanyProfile(), getSessionUser()]);
  return (
    <>
      <PublicNav
        name={company.name}
        hasLogo={company.hasLogo}
        links={navLinks}
        user={user ? { name: user.name, home: homeFor(user.role) } : null}
      />
      <div id="main" className="flex flex-1 flex-col">{children}</div>
      <PublicFooter company={company} />
    </>
  );
}
