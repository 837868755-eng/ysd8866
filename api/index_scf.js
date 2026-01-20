
const app = require('./dist/app.js').default;
const PORT = process.env.PORT || 9000;

app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});
