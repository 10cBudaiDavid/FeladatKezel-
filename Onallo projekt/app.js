import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import * as db from './db.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.getUserByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email
      }
    });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    const existingUser = db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = db.createUser(email, hashedPassword);

    res.json({
      message: 'User created successfully',
      userId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('REGISTER ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/tasks', (req, res) => {
  try {
    const tasks = db.getAllTasks();
    res.json(tasks);
  } catch (error) {
    console.error('GET TASKS ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/tasks', (req, res) => {
  try {
    const { title, description, user_id, deadline } = req.body;

    const result = db.createTask(
      user_id,
      title,
      description,
      'Terv',
      deadline
    );

    res.json({
      message: 'Task created successfully',
      taskId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('CREATE TASK ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/tasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, deadline } = req.body;

    db.updateTask(id, title, description, status, deadline);
    res.json({ message: 'Task updated successfully' });
  } catch (error) {
    console.error('UPDATE TASK ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/tasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.deleteTask(id);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('DELETE TASK ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/users', (req, res) => {
  try {
    const users = db.getAllUsers();
    res.json(users.map(u => ({ id: u.id, email: u.email })));
  } catch (error) {
    console.error('GET USERS ERROR:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server runs on port ${PORT}`);
});
