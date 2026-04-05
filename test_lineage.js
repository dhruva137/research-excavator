async function testLineage() {
  const paperId = "1706.03762"; // Attention Is All You Need
  console.log("Calling /api/paper-lineage...");
  const res = await fetch(`http://localhost:3000/api/paper-lineage?paperId=${paperId}`);
  
  if (!res.ok) {
    console.error("HTTP Status:", res.status);
    console.error(await res.text());
    return;
  }
  
  const data = await res.json();
  console.log("Lineage result:", data.stats);
  if (data.nodes && data.nodes.length > 0) {
    console.log("SUCCESS: Lineage fetched correctly.");
  } else {
    console.log("FAILURE: No nodes returned.");
  }
}

testLineage().catch(console.error);
