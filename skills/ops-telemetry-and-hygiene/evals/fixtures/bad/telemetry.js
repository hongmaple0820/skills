analytics.track('checkout_submit', { phone: '13800000000', idCard: 'masked-fixture' });
localStorage.setItem('site_views_pv', '9999');
await redisClient.set('session:orphan', 'active');
