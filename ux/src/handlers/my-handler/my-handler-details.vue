<script setup lang="ts">
import { useComponentRegistration } from '@assetview/sdk/ux';
import { BudgetingHandlerInfo } from '../../index.ctx.js';

useComponentRegistration({ id: 'my-handler-details', managedInfo: BudgetingHandlerInfo });

// TODO: define props and component logic
</script>

<template>
  <div class="my-handler-details">
    <!-- TODO: render handler details -->
  </div>
</template>
