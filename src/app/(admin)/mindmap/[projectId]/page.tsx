import Page from "@/app/projects/id/page";

export default async function MindmapPage({ params }: { params: Promise<{ projectId: string }> }) {
    const {projectId} = await params;
    console.log('Mindmap Page ID:', projectId);
  return <Page id={projectId} />; // Pass params directly
}
