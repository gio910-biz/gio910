// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title Gio910Timelock
 * @notice Kas Holding (Treasury) on-chain untuk Full DAO PT GIO910.
 *         Setelah deploy Gio910Governor:
 *         1. Berikan PROPOSER_ROLE & CANCELLER_ROLE ke alamat Gio910Governor.
 *         2. Berikan EXECUTOR_ROLE ke address(0) agar siapa pun bisa mengeksekusi proposal yang sudah lolos masa tunggu.
 *         3. Pindahkan ownership Gio910Token ke alamat Gio910Timelock ini.
 *
 * Parameter awal saat deploy di Remix IDE:
 *   - minDelay  : 86400 (24 jam untuk Mainnet Base) atau 60 (1 menit untuk uji coba Base Sepolia)
 *   - proposers : [] (kosong dulu, isi setelah Gio910Governor dideploy)
 *   - executors : ["0x0000000000000000000000000000000000000000"]
 *   - admin     : <alamat wallet Owner / Safe Multi-Sig Anda>
 */
contract Gio910Timelock is TimelockController {
    constructor(
        uint256 minDelay,
        address[] memory proposers,
        address[] memory executors,
        address admin
    ) TimelockController(minDelay, proposers, executors, admin) {}
}
