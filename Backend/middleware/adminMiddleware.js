const verifyAdmin = (req, res, next) => {
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!req.user || !req.user.email) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized'
    });
  }

  if (req.user.email !== adminEmail) {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Admin only.' 
    });
  }
  
  next();
};

module.exports = verifyAdmin;