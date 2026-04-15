const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const { isFixedLocationTestResponder, getTestResponderByIdentifier } = require('../config/testResponders');

// Register
router.post('/register', [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['citizen', 'police', 'ambulance']).withMessage('Valid role is required')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const { name, email, phone, password, role } = req.body;
        const userModel = new User(req.db);
        const normalizedEmail = String(email).trim().toLowerCase();
        const normalizedName = String(name).trim();
        const normalizedPhone = String(phone).trim();

        const existingUser = await userModel.findByEmail(normalizedEmail);
        if (existingUser) {
            return res.status(409).json({ message: "Email already registered. Please use a different email." });
        }

        await userModel.create({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password,
            role
        });

        res.status(201).json({ message: "User registered successfully" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, username, password, latitude, longitude } = req.body;
        const userModel = new User(req.db);
        const identifier = String(email || username || '').trim();
        const testResponder = getTestResponderByIdentifier(identifier);

        if (!identifier || !password) {
            return res.status(400).json({ message: 'Username/email and password are required' });
        }

        let user = null;
        let looksHashed = false;
        let candidates = [];

        // Deterministic login for seeded test responders (email/name/phone identifier supported).
        if (testResponder && password === testResponder.password) {
            user = await userModel.findByEmail(testResponder.email);
            if (!user) {
                await userModel.create({
                    name: testResponder.name,
                    email: testResponder.email,
                    phone: testResponder.phone,
                    password: testResponder.password,
                    role: testResponder.role,
                    location_lat: testResponder.location_lat,
                    location_lng: testResponder.location_lng
                });
                user = await userModel.findByEmail(testResponder.email);
            } else {
                const repairedHash = await bcrypt.hash(testResponder.password, 10);
                await userModel.updatePassword(user.user_id, repairedHash);
                // Keep fixed-location test responders in sync with config on each login.
                await userModel.updateLocation(
                    user.user_id,
                    testResponder.location_lat,
                    testResponder.location_lng
                );
                user = await userModel.findByEmail(testResponder.email);
            }
            looksHashed = true;
        }

        if (!user) {
            candidates = await userModel.findByLoginIdentifier(identifier);
            if (!candidates || candidates.length === 0) {
                return res.status(400).json({ message: "Invalid credentials" });
            }
        }

        if (!user) {
            for (const candidate of candidates) {
                const storedPassword = String(candidate.password || '');
                const hashed = storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$');
                const isMatch = hashed ? await userModel.validatePassword(password, storedPassword) : password === storedPassword;
                if (isMatch) {
                    user = candidate;
                    looksHashed = hashed;
                    break;
                }
            }
        }

        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        // Migrate legacy plaintext passwords to bcrypt hash on successful login.
        if (!looksHashed) {
            const upgradedHash = await bcrypt.hash(password, 10);
            await userModel.updatePassword(user.user_id, upgradedHash);
        }

        const isFixedLocationUser = isFixedLocationTestResponder(user.email);

        // Update location for police and ambulance on login
        if ((user.role === 'police' || user.role === 'ambulance') && !isFixedLocationUser && latitude && longitude) {
            await userModel.updateLocation(user.user_id, latitude, longitude);
        }

        const token = jwt.sign(
            { id: user.user_id, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: "1d" }
        );

        res.json({
            token,
            user: {
                role: user.role,
                email: user.email,
                skipLocationUpdate: isFixedLocationUser
            }
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update responder location after login
router.put('/location', [
    authenticateToken,
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        if (req.user.role !== 'police' && req.user.role !== 'ambulance') {
            return res.status(403).json({ message: 'Only responders can update login location' });
        }

        const userModel = new User(req.db);
        const currentUser = await userModel.findById(req.user.userId);
        if (currentUser && isFixedLocationTestResponder(currentUser.email)) {
            return res.json({ message: 'Location is fixed for this test responder account' });
        }

        const { latitude, longitude } = req.body;
        await userModel.updateLocation(req.user.userId, latitude, longitude);

        res.json({ message: 'Location updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
