import assert from "node:assert/strict"
import { test } from "node:test"
import { getConversationPeer } from "./get-conversation-peer.ts"

const peer = {
  userId: "peer",
  displayName: "Vale",
  username: "sonar-2048",
  Profile: { photoUrl: null },
}
const connection = { senderId: "peer", receiverId: "me", Sender: peer }

test("an accepted connection hydrates the first chat before any message arrives", () => {
  const user = getConversationPeer("peer", [], [], [connection])
  assert.equal(user?.displayName, "Vale")
  assert.equal(user?.username, "sonar-2048")
  assert.equal(user?.Profile?.photoUrl, null)
})

test("a partial socket or optimistic message preserves the available peer", () => {
  const messages = [
    { senderId: "peer", Sender: { userId: "peer" } },
    { senderId: "me", receiverId: "peer" },
  ]
  const user = getConversationPeer("peer", messages, [], [connection])
  assert.equal(user?.displayName, "Vale")
  assert.equal(getConversationPeer("peer", messages, [], []), undefined)
})
