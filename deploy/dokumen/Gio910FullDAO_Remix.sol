// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// ============================================================================
// PT GIO910 — FULL DAO ALL-IN-ONE CONTRACT (Siap Paste di https://remix.ethereum.org/)
// Jaringan Uji Coba Gratis : Base Sepolia (Chain ID 84532)
// Jaringan Produksi        : Base Mainnet (Chain ID 8453)
// Compiler Remix           : 0.8.24 (EVM Version: cancun / paris, Optimization: ON 200)
// ============================================================================

import {ERC20} from "@openzeppelin/contracts@5.1.0/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts@5.1.0/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts@5.1.0/token/ERC20/extensions/ERC20Votes.sol";
import {Ownable} from "@openzeppelin/contracts@5.1.0/access/Ownable.sol";
import {Nonces} from "@openzeppelin/contracts@5.1.0/utils/Nonces.sol";
import {Governor} from "@openzeppelin/contracts@5.1.0/governance/Governor.sol";
import {GovernorSettings} from "@openzeppelin/contracts@5.1.0/governance/extensions/GovernorSettings.sol";
import {GovernorCountingSimple} from "@openzeppelin/contracts@5.1.0/governance/extensions/GovernorCountingSimple.sol";
import {GovernorVotes} from "@openzeppelin/contracts@5.1.0/governance/extensions/GovernorVotes.sol";
import {GovernorVotesQuorumFraction} from "@openzeppelin/contracts@5.1.0/governance/extensions/GovernorVotesQuorumFraction.sol";
import {GovernorTimelockControl} from "@openzeppelin/contracts@5.1.0/governance/extensions/GovernorTimelockControl.sol";
import {TimelockController} from "@openzeppelin/contracts@5.1.0/governance/TimelockController.sol";
import {IVotes} from "@openzeppelin/contracts@5.1.0/governance/utils/IVotes.sol";

/// @title 1. Gio910Token — Token Suara Holding (G910 · Maks 10 Juta · Mode Timestamp)
contract Gio910Token is ERC20, ERC20Permit, ERC20Votes, Ownable {
    uint256 public constant MAX_SUPPLY = 10_000_000 * 1e18;

    constructor(address initialOwner, uint256 initialSupply)
        ERC20("Gio910 Gerai Governance", "G910")
        ERC20Permit("Gio910 Gerai Governance")
        Ownable(initialOwner)
    {
        require(initialSupply <= MAX_SUPPLY, "Melebihi batas suplai");
        if (initialSupply > 0) {
            _mint(initialOwner, initialSupply);
        }
    }

    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Melebihi MAX_SUPPLY");
        _mint(to, amount);
    }

    function clock() public view override returns (uint48) {
        return uint48(block.timestamp);
    }

    // solhint-disable-next-line func-name-mixedcase
    function CLOCK_MODE() public pure override returns (string memory) {
        return "mode=timestamp";
    }

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Votes)
    {
        super._update(from, to, value);
    }

    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}

/// @title 2. Gio910Timelock — Kas Holding On-Chain (Treasury TimelockController)
contract Gio910Timelock is TimelockController {
    constructor(
        uint256 minDelay,
        address[] memory proposers,
        address[] memory executors,
        address admin
    ) TimelockController(minDelay, proposers, executors, admin) {}
}

/// @title 3. Gio910Governor — Kontrak Voting & Eksekusi Otomatis Full DAO PT GIO910
contract Gio910Governor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl
{
    constructor(
        IVotes _token,
        TimelockController _timelock,
        uint48 _votingDelaySeconds,
        uint32 _votingPeriodSeconds,
        uint256 _proposalThreshold,
        uint256 _quorumPercent
    )
        Governor("Gio910HoldingDAO")
        GovernorSettings(_votingDelaySeconds, _votingPeriodSeconds, _proposalThreshold)
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(_quorumPercent)
        GovernorTimelockControl(_timelock)
    {}

    function votingDelay() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.votingDelay();
    }

    function votingPeriod() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.votingPeriod();
    }

    function quorum(uint256 timepoint) public view override(Governor, GovernorVotesQuorumFraction) returns (uint256) {
        return super.quorum(timepoint);
    }

    function state(uint256 proposalId) public view override(Governor, GovernorTimelockControl) returns (ProposalState) {
        return super.state(proposalId);
    }

    function proposalNeedsQueuing(uint256 proposalId) public view override(Governor, GovernorTimelockControl) returns (bool) {
        return super.proposalNeedsQueuing(proposalId);
    }

    function proposalThreshold() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.proposalThreshold();
    }

    function _queueOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint48) {
        return super._queueOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _executeOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) {
        super._executeOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _cancel(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint256) {
        return super._cancel(targets, values, calldatas, descriptionHash);
    }

    function _executor() internal view override(Governor, GovernorTimelockControl) returns (address) {
        return super._executor();
    }
}
