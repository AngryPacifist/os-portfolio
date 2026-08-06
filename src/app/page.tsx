import Desktop from "@/components/os/Desktop";
import { fetchSubstackFeed } from "@/utils/substack";
import { fetchPlaylistTracks } from "@/utils/playlist";

export const revalidate = 3600;

export default async function Home() {
    const [feed, tracks] = await Promise.all([fetchSubstackFeed(), fetchPlaylistTracks()]);
    return (
        <main>
            <Desktop feed={feed} tracks={tracks} />
        </main>
    );
}
