import { useEffect, useMemo, useState } from "react";
import { Search, MessageSquare, PlusCircle } from "lucide-react";
import "./App.css";

import { db, auth, provider } from "./firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  doc,
  updateDoc,
} from "firebase/firestore";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const topics = [
  "All",
  "Mechanical",
  "Electrical",
  "Software",
  "College Advice",
  "CAD",
  "Robotics",
];

function App() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");
  const [newPost, setNewPost] = useState({
    title: "",
    body: "",
    topic: "Mechanical",
  });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postData = snapshot.docs.map((docItem) => ({
        id: docItem.id,
        ...docItem.data(),
      }));
      setPosts(postData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesTopic = topicFilter === "All" || post.topic === topicFilter;
      const text =
        `${post.title || ""} ${post.body || ""} ${post.author || ""} ${post.topic || ""}`.toLowerCase();
      return matchesTopic && text.includes(search.toLowerCase());
    });
  }, [posts, search, topicFilter]);

  async function handleGoogleSignIn() {
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Sign in error:", error);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  }

  async function handleCreatePost() {
    if (!user) {
      alert("Please sign in first.");
      return;
    }

    if (!newPost.title.trim() || !newPost.body.trim()) return;

    await addDoc(collection(db, "posts"), {
      title: newPost.title.trim(),
      body: newPost.body.trim(),
      author: user.displayName || "Anonymous",
      authorEmail: user.email || "",
      topic: newPost.topic,
      createdAt: serverTimestamp(),
      replies: [],
    });

    setNewPost({
      title: "",
      body: "",
      topic: "Mechanical",
    });
  }

  async function handleAddReply(postId) {
    if (!user) {
      alert("Please sign in first.");
      return;
    }

    const draft = replyDrafts[postId];

    if (!draft?.text?.trim()) return;

    const postRef = doc(db, "posts", postId);
    const currentPost = posts.find((p) => p.id === postId);
    const existingReplies = currentPost?.replies || [];

    const newReply = {
      author: user.displayName || "Anonymous",
      authorEmail: user.email || "",
      text: draft.text.trim(),
      role: draft.role || "Engineer",
      createdAt: Date.now(),
    };

    await updateDoc(postRef, {
      replies: [...existingReplies, newReply],
    });

    setReplyDrafts((prev) => ({
      ...prev,
      [postId]: { text: "", role: "Engineer" },
    }));
  }

  return (
    <div className="page">
      <div className="container">
        <header className="hero">
          <div className="top-bar">
            <div>
              <h1>Momentum Engineering</h1>
              <p>
                A place where students ask engineering questions and get advice from
                engineers and experienced students.
              </p>
            </div>

            <div className="auth-box">
              {user ? (
                <>
                  <p className="signed-in-text">
                    Signed in as <strong>{user.displayName}</strong>
                  </p>
                  <button onClick={handleSignOut}>Sign Out</button>
                </>
              ) : (
                <button onClick={handleGoogleSignIn}>Sign in with Google</button>
              )}
            </div>
          </div>
        </header>

        <section className="panel">
          <h2><PlusCircle size={18} /> Create a Question</h2>

          {!user && (
            <p className="empty">Sign in to create a post.</p>
          )}

          <input
            type="text"
            placeholder="Question title"
            value={newPost.title}
            onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
          />

          <textarea
            placeholder="Describe your question"
            rows="5"
            value={newPost.body}
            onChange={(e) => setNewPost({ ...newPost, body: e.target.value })}
          />

          <select
            value={newPost.topic}
            onChange={(e) => setNewPost({ ...newPost, topic: e.target.value })}
          >
            {topics
              .filter((t) => t !== "All")
              .map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
          </select>

          <button onClick={handleCreatePost}>Publish Question</button>
        </section>

        <section className="panel">
          <h2><Search size={18} /> Browse Questions</h2>

          <input
            type="text"
            placeholder="Search questions"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
          >
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>

          <div className="posts">
            {loading ? (
              <p className="empty">Loading posts...</p>
            ) : filteredPosts.length === 0 ? (
              <p className="empty">No questions found.</p>
            ) : (
              filteredPosts.map((post) => (
                <div className="post" key={post.id}>
                  <h3>{post.title}</h3>
                  <p className="meta">
                    By {post.author} · {post.topic}
                  </p>
                  <p>{post.body}</p>

                  <div className="replies">
                    <p className="reply-title">
                      <MessageSquare size={16} /> Replies
                    </p>

                    {post.replies && post.replies.length > 0 ? (
                      post.replies.map((reply, index) => (
                        <div className="reply" key={index}>
                          <p>
                            <strong>{reply.author}</strong> · {reply.role}
                          </p>
                          <p>{reply.text}</p>
                        </div>
                      ))
                    ) : (
                      <p className="empty">No replies yet.</p>
                    )}

                    <div className="reply-form">
                      {!user && (
                        <p className="empty">Sign in to reply.</p>
                      )}

                      <select
                        value={replyDrafts[post.id]?.role || "Engineer"}
                        onChange={(e) =>
                          setReplyDrafts({
                            ...replyDrafts,
                            [post.id]: {
                              ...replyDrafts[post.id],
                              text: replyDrafts[post.id]?.text || "",
                              role: e.target.value,
                            },
                          })
                        }
                      >
                        <option value="Engineer">Engineer</option>
                        <option value="College Student">College Student</option>
                        <option value="Student">Student</option>
                      </select>

                      <textarea
                        rows="3"
                        placeholder="Write a reply"
                        value={replyDrafts[post.id]?.text || ""}
                        onChange={(e) =>
                          setReplyDrafts({
                            ...replyDrafts,
                            [post.id]: {
                              ...replyDrafts[post.id],
                              text: e.target.value,
                              role: replyDrafts[post.id]?.role || "Engineer",
                            },
                          })
                        }
                      />

                      <button onClick={() => handleAddReply(post.id)}>
                        Post Reply
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;