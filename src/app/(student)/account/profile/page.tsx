import type { Metadata } from "next";
import { getStudent } from "@/components/student/data";
import { ProfileCard } from "@/components/student/ProfileCard";
import { Title } from "@/components/student/parts";
import { rowToProfile } from "@/lib/data/map";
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
        profile={{ fullName: user.fullName, ...rowToProfile(data) }} />
    </>
  );
}
