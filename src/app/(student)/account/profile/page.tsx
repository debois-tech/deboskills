import type { Metadata } from "next";
import { getStudent } from "@/components/student/data";
import { ProfileCard } from "@/components/student/ProfileCard";
import { Title } from "@/components/student/parts";
import { getTags } from "@/lib/data/public";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getStudent();
  const [tags, { data, error }] = await Promise.all([
    getTags(),
    (await serverClient()).from("profiles").select("phone, city, state, country, interest_ids").eq("id", user.userId).maybeSingle(),
  ]);
  if (error) throw new Error(`profiles: ${error.message}`);
  return (
    <>
      <Title>Profile</Title>
      <ProfileCard email={user.email} tags={tags}
        profile={{ fullName: user.fullName, phone: data?.phone ?? "", city: data?.city ?? "", state: data?.state ?? "", country: data?.country ?? "", interestIds: (data?.interest_ids as string[] | null) ?? [] }} />
    </>
  );
}
