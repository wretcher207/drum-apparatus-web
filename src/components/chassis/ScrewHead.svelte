<script lang="ts">
  let { variant = 1, position = '' }: { variant?: 1 | 2 | 3 | 4; position?: '' | 'tl' | 'tr' | 'bl' | 'br' } = $props();
</script>
<span class="screw r{variant} {position}" aria-hidden="true"></span>
