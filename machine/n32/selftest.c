#include "libn32.h"

static volatile int32_t dividend = -187;
static volatile int32_t divisor = 9;
static volatile uint32_t product;
static volatile uint32_t zero_block[8];

// Force linked read-only storage and exercise byte loads in the output loop.
static const char pass[] = "N32 C PASS\n";
static const char fail[] = "N32 C FAIL\n";

static __attribute__((noinline)) void print(const char *message)
{
    while (*message) {
        n32_write(N32_DEBUG_CHAR, (uint8_t)*message++);
    }
}

void n32_main(void)
{
    for (unsigned index = 0; index < 8; index++) {
        if (zero_block[index]) {
            print(fail);
            return;
        }
    }
    if (n32_vblanks != 0 || dividend != -187 || divisor != 9) {
        print(fail);
        return;
    }

    product = (uint32_t)dividend * (uint32_t)divisor;
    if (product != (uint32_t)-1683 || dividend / divisor != -20) {
        print(fail);
        return;
    }

    uint32_t frame = n32_read(N32_FRAME_COUNTER);
    n32_enable_vblank();
    n32_wait_irq();
    if (n32_vblanks != 1 || n32_read(N32_IRQ_PENDING) != 0 ||
        n32_read(N32_FRAME_COUNTER) != frame + 1) {
        print(fail);
        return;
    }
    print(pass);
}
