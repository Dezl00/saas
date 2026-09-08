import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import StaffLoginForm from "./StaffLoginForm";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "تسجيل دخول فريق العمل",
};

export default async function StaffLoginPage(props: {
  params: Promise<{ subdomain: string }>;
}) {
  const params = await props.params;
  
  const stripped = params.subdomain.replace(/^www\./, "");
  const withWww = "www." + stripped;

  const store = await prisma.store.findFirst({
    where: {
      OR: [
        { subdomain: stripped },
        { subdomain: withWww },
        { domains: { some: { name: stripped } } },
        { domains: { some: { name: withWww } } }
      ]
    },
    select: { id: true, name: true, logo: true, subdomain: true },
  });

  if (!store) {
    notFound();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-[32px] p-8 border border-surface-200">
          <div className="text-center mb-8">
            {store.logo ? (
              <img 
                src={store.logo} 
                alt={store.name} 
                className="w-20 h-20 mx-auto rounded-[24px] object-cover mb-4"
              />
            ) : (
              <div className="w-20 h-20 mx-auto bg-primary-100 text-primary-600 rounded-[24px] flex items-center justify-center text-2xl font-bold mb-4">
                {store.name.charAt(0)}
              </div>
            )}
            <h1 className="text-2xl font-bold text-surface-950 mb-2">تسجيل دخول الموظفين</h1>
            <p className="text-surface-500">مرحباً بك في {store.name}</p>
          </div>

          <StaffLoginForm subdomain={store.subdomain || ""} />
        </div>
      </div>
    </div>
  );
}
