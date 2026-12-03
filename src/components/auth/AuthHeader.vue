<template>
  <header class="brand-header">
    <div class="logo-container">
      <span class="logo-text">Journal</span><span class="logo-accent"> Trading</span>
    </div>
  </header>
</template>

<style scoped>
.brand-header {
  margin-top: 10vh;
  text-align: center;
}

.logo-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 10px;
}

.logo-text,
.logo-accent {
  font-size: 3.5rem;
  font-weight: 900;
  letter-spacing: -2px;
}

.logo-text {
  color: #ffffff;
}

.logo-accent {
  color: #d4ff5a;
}

@media (max-width: 380px) {
  .logo-text,
  .logo-accent {
    font-size: 2.8rem;
  }
}
</style>
