import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  deleteDoc, 
  doc, 
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';

const GuestBook = () => {
  const [entries, setEntries] = useState([]);
  const [newName, setNewName] = useState('');
  const [newMessage, setNewMessage] = useState('');
  
  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editMessage, setEditMessage] = useState('');

  const collectionRef = collection(db, 'guestbook');

  // Fetch real-time data
  useEffect(() => {
    // We order by createdAt descending (newest first)
    const q = query(collectionRef, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setEntries(data);
    }, (error) => {
      console.error("Error fetching guestbook entries: ", error);
    });

    return () => unsubscribe();
  }, []);

  // Add new entry
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newMessage.trim()) return;

    try {
      await addDoc(collectionRef, {
        name: newName,
        message: newMessage,
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewMessage('');
    } catch (error) {
      console.error("Error adding document: ", error);
      alert("글을 저장하는 중 오류: " + error.message);
    }
  };

  // Delete entry
  const handleDelete = async (id) => {
    if (window.confirm("정말로 삭제하시겠습니까?")) {
      try {
        await deleteDoc(doc(db, 'guestbook', id));
      } catch (error) {
        console.error("Error deleting document: ", error);
        alert("글을 삭제하는 중 오류가 발생했습니다.");
      }
    }
  };

  // Start editing
  const startEdit = (entry) => {
    setEditingId(entry.id);
    setEditMessage(entry.message);
  };

  // Save edit
  const handleUpdate = async (id) => {
    if (!editMessage.trim()) return;
    
    try {
      await updateDoc(doc(db, 'guestbook', id), {
        message: editMessage,
        updatedAt: serverTimestamp()
      });
      setEditingId(null);
      setEditMessage('');
    } catch (error) {
      console.error("Error updating document: ", error);
      alert("글을 수정하는 중 오류가 발생했습니다.");
    }
  };

  // Format date
  const formatDate = (timestamp) => {
    if (!timestamp) return '방금 전';
    const date = timestamp.toDate();
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="app-container">
      <h1 className="title">방명록</h1>
      
      {/* Input Form */}
      <form onSubmit={handleSubmit} className="guestbook-form">
        <div className="input-group">
          <label htmlFor="name">이름</label>
          <input 
            type="text" 
            id="name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="이름을 입력하세요"
            maxLength={30}
          />
        </div>
        <div className="input-group">
          <label htmlFor="message">메시지</label>
          <textarea 
            id="message"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="따뜻한 메시지를 남겨주세요"
            maxLength={500}
          />
        </div>
        <button type="submit" className="submit-btn" disabled={!newName.trim() || !newMessage.trim()}>
          방명록 쓰기
        </button>
      </form>

      {/* Guestbook List */}
      <div className="guestbook-list">
        {entries.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
            아직 작성된 방명록이 없습니다. 첫 번째 글을 남겨주세요!
          </div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="guestbook-card">
              <div className="card-header">
                <span className="card-name">{entry.name}</span>
                <span className="card-date">
                  {formatDate(entry.createdAt)}
                  {entry.updatedAt && ' (수정됨)'}
                </span>
              </div>
              
              {editingId === entry.id ? (
                // Editing View
                <div className="edit-form">
                  <textarea 
                    value={editMessage}
                    onChange={(e) => setEditMessage(e.target.value)}
                  />
                  <div className="edit-actions">
                    <button className="cancel-btn" onClick={() => setEditingId(null)}>취소</button>
                    <button className="edit-btn" onClick={() => handleUpdate(entry.id)}>저장</button>
                  </div>
                </div>
              ) : (
                // Normal View
                <>
                  <div className="card-content">{entry.message}</div>
                  <div className="card-actions">
                    <button className="action-btn edit" onClick={() => startEdit(entry)}>수정</button>
                    <button className="action-btn delete" onClick={() => handleDelete(entry.id)}>삭제</button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default GuestBook;
